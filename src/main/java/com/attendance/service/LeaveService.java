package com.attendance.service;

import com.attendance.entity.Leave;
import com.attendance.vo.LeaveVO;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

public interface LeaveService extends IService<Leave> {
    List<LeaveVO> listLeaveWithEmp();

}
